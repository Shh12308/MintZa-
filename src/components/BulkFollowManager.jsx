
import React, { useState, useEffect } from 'react';
import {
  Users,
  UserMinus,
  Check,
  X,
  Loader2,
  CheckSquare,
  Square
} from 'lucide-react';
import axios from 'axios';
import { BACKEND } from '../utils/api';

export default function BulkFollowManager({
  users = [],
  mode = 'following',
  onRemoveFollower,
  onComplete
}) {
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [removedIds, setRemovedIds] = useState([]);
  const [message, setMessage] = useState('');

  const isFollowingMode = mode === 'following';

  const getUserId = (user) => Number(user.id || user.userId);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('mintza_token');

    return token
      ? { Authorization: `Bearer ${token}` }
      : {};
  };

  const availableUsers = users.filter(
    user => !removedIds.includes(getUserId(user))
  );

  const allSelected =
    availableUsers.length > 0 &&
    availableUsers.every(user =>
      selected.includes(getUserId(user))
    );

  useEffect(() => {
    const validIds = users.map(getUserId);

    setSelected(prev =>
      prev.filter(id => validIds.includes(id))
    );

    setRemovedIds(prev =>
      prev.filter(id => validIds.includes(id))
    );
  }, [users]);

  const toggleUser = (id) => {
    setSelected(prev =>
      prev.includes(id)
        ? prev.filter(userId => userId !== id)
        : [...prev, id]
    );

    setMessage('');
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelected([]);
    } else {
      setSelected(
        availableUsers.map(getUserId)
      );
    }

    setMessage('');
  };

  const handleBulkAction = async () => {
    if (!selected.length || loading) return;

    const actionUsers = availableUsers.filter(user =>
      selected.includes(getUserId(user))
    );

    if (!actionUsers.length) return;

    const confirmed = window.confirm(
      isFollowingMode
        ? `Are you sure you want to unfollow ${actionUsers.length} ${actionUsers.length === 1 ? 'person' : 'people'}?`
        : `Are you sure you want to remove ${actionUsers.length} ${actionUsers.length === 1 ? 'follower' : 'followers'}?`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage('');

    try {
      const results = await Promise.allSettled(
        actionUsers.map(user => {
          const id = getUserId(user);

          if (isFollowingMode) {
            // Existing unfollow endpoint
            return axios.delete(
              `${BACKEND}/api/users/${id}/follow`,
              {
                headers: getAuthHeaders()
              }
            );
          }

          // The parent supplies the backend operation
          // for removing a follower.
          if (!onRemoveFollower) {
            throw new Error(
              'Remove follower handler is not configured.'
            );
          }

          return onRemoveFollower(user);
        })
      );

      const successfulIds = [];
      const failedIds = [];

      results.forEach((result, index) => {
        const id = getUserId(actionUsers[index]);

        if (result.status === 'fulfilled') {
          successfulIds.push(id);
        } else {
          failedIds.push(id);

          console.error(
            `Failed to process user ${id}:`,
            result.reason
          );
        }
      });

      setRemovedIds(prev => [
        ...prev,
        ...successfulIds
      ]);

      setSelected(failedIds);

      if (successfulIds.length > 0) {
        onComplete?.({
          successfulIds,
          failedIds,
          mode
        });
      }

      if (failedIds.length === 0) {
        setMessage(
          `Successfully ${isFollowingMode ? 'unfollowed' : 'removed'} ${successfulIds.length} ${successfulIds.length === 1 ? 'person' : 'people'}.`
        );
      } else {
        setMessage(
          `Successfully processed ${successfulIds.length}. ${failedIds.length} failed. You can retry the selected people.`
        );
      }

    } catch (error) {
      console.error('Bulk follow action failed:', error);
      setMessage(
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getName = (user) =>
    user.name ||
    user.fullName ||
    user.username ||
    'User';

  const getAvatar = (user) =>
    user.profilePicture ||
    user.profile_picture ||
    user.avatar ||
    null;

  return (
    <div className="w-full space-y-4">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-white">
            {isFollowingMode
              ? 'Following'
              : 'Followers'}
          </h3>

          <p className="text-sm text-gray-400">
            {availableUsers.length} people
          </p>
        </div>

        {availableUsers.length > 0 && (
          <button
            type="button"
            onClick={toggleSelectAll}
            disabled={loading}
            className="flex items-center gap-2 text-sm font-medium text-blue-400 hover:text-blue-300"
          >
            {allSelected ? (
              <CheckSquare size={17} />
            ) : (
              <Square size={17} />
            )}

            {allSelected
              ? 'Deselect all'
              : 'Select all'}
          </button>
        )}
      </div>

      {/* SELECTED COUNT */}
      {selected.length > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-blue-500/20 bg-blue-500/10 p-3">
          <span className="text-sm text-blue-300">
            {selected.length} selected
          </span>

          <button
            type="button"
            onClick={() => setSelected([])}
            disabled={loading}
            className="text-sm text-gray-400 hover:text-white"
          >
            Clear selection
          </button>
        </div>
      )}

      {/* USER LIST */}
      <div className="space-y-2">

        {availableUsers.map(user => {
          const id = getUserId(user);
          const isSelected = selected.includes(id);
          const avatar = getAvatar(user);

          return (
            <button
              key={id}
              type="button"
              disabled={loading}
              onClick={() => toggleUser(id)}
              className={`
                flex w-full items-center gap-3
                rounded-xl border p-3 text-left
                transition-all

                ${
                  isSelected
                    ? 'border-blue-500/50 bg-blue-500/10'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                }
              `}
            >
              {/* CHECKBOX */}
              <div className={`
                flex h-5 w-5 shrink-0 items-center
                justify-center rounded-md border

                ${
                  isSelected
                    ? 'border-blue-500 bg-blue-500 text-white'
                    : 'border-gray-500'
                }
              `}>
                {isSelected && <Check size={14} />}
              </div>

              {/* AVATAR */}
              {avatar ? (
                <img
                  src={avatar}
                  alt={getName(user)}
                  className="h-11 w-11 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-700">
                  <Users size={19} className="text-gray-300" />
                </div>
              )}

              {/* USER DETAILS */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {getName(user)}
                </p>

                {user.username && (
                  <p className="truncate text-xs text-gray-400">
                    @{user.username}
                  </p>
                )}
              </div>

              {isSelected && (
                <Check
                  size={18}
                  className="shrink-0 text-blue-400"
                />
              )}
            </button>
          );
        })}

        {availableUsers.length === 0 && (
          <div className="py-12 text-center">
            <Users
              size={36}
              className="mx-auto mb-3 text-gray-500"
            />

            <p className="font-semibold text-white">
              No people to display
            </p>

            <p className="mt-1 text-sm text-gray-400">
              This list is currently empty.
            </p>
          </div>
        )}
      </div>

      {/* RESULT MESSAGE */}
      {message && (
        <div className="rounded-lg bg-white/5 p-3 text-sm text-gray-300">
          {message}
        </div>
      )}

      {/* BULK ACTION */}
      {selected.length > 0 && (
        <button
          type="button"
          onClick={handleBulkAction}
          disabled={loading}
          className="
            flex w-full items-center justify-center gap-2
            rounded-xl bg-red-500 px-5 py-3
            font-semibold text-white
            transition hover:bg-red-600
            disabled:cursor-not-allowed disabled:opacity-50
          "
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <UserMinus size={18} />

              {isFollowingMode
                ? `Unfollow Selected (${selected.length})`
                : `Remove Selected Followers (${selected.length})`}
            </>
          )}
        </button>
      )}
    </div>
  );
}
